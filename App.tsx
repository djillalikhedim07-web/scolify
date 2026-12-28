import { ScolifyProvider, useScolify } from './context/ScolifyContext';
import { hasFeature } from './data/plans';
import { TopBar } from './components/TopBar';
import { SuperAdminDashboard } from './components/superadmin/SuperAdminDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { TeacherView } from './components/teacher/TeacherView';
import { ParentView } from './components/parent/ParentView';
import { PublicRegistrationModal } from './components/PublicRegistrationModal';
import { Toast } from './components/Toast';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AmbientRoleBackground } from './components/AmbientRoleBackground';
import { LoginPage } from './components/LoginPage';
import { CredentialsCardModal } from './components/CredentialsCardModal';
import { SuspendedSchoolScreen } from './components/SuspendedSchoolScreen';
import { WelcomeModal } from './components/WelcomeModal';

function AppShell() {
  const {
    isLoading,
    lang,
    darkMode,
    role,
    setRole,
    authSession,
    welcomeSession,
    setWelcomeSession,
    activeCredentialCard,
    setActiveCredentialCard,
    parentPreRegSchoolId,
    setParentPreRegSchoolId,
    toast,
    dismissToast,
    showToast,
    handleToggleLang,
    handleChangeLang,
    handleToggleDarkMode,
    handleAuthenticate,
    handleLogout,

    schools,
    classes,
    setActiveSchoolId,
    students,
    staff,
    transfers,
    staffTransfers,
    reports,
    announcements,
    invoiceHistory,
    remindedIds,
    busRoutes,
    transportAssignments,
    expenses,
    preRegistrations,
    pickupPersons,
    absenceRequests,
    homework,
    curriculumSubjects,
    exemptions,
    gradebook,
    termGradebook,
    publishedClasses,
    publishedStudentReports,
    submittedClasses,
    gradesByStudent,
    portfolioItems,
    studentLogs,
    staffLogs,
    credentials,
    docRequests,
    gradeLockConfig,
    financialSnapshots,
    superAdminSnapshots,
    tuitionPackages,
    adminNotifications,
    primaryEvals,
    tamazightEnabled,
    setTamazightEnabled,
    parentNotifications,
    activeTerm,
    setActiveTerm,
    revenueSeries,

    activeSchool,
    activeSchoolClasses,
    activeSchoolStudents,
    activeSchoolStaff,
    activeSchoolAnnouncements,
    activeSchoolBusRoutes,
    activeSchoolTransport,
    activeSchoolCanteen,
    activeSchoolExpenses,
    activeSchoolPreRegs,
    activeSchoolAbsences,
    activeSchoolHomework,
    activeSchoolSubjects,
    activeSchoolPickupLogs,
    activeSchoolArchivedMonths,
    activeSchoolDocRequests,

    handleUpdateTuitionPackage,
    handleMarkAllNotificationsRead,
    handleUpdatePrimaryEval,
    handleTogglePrimaryStudentPublish,
    handlePublishPrimaryLevelResults,
    handleSaveRemedialResults,
    handleSubmitClassGradesForReview,
    handleToggleStudentReportPublish,
    handlePublishClassGrades,
    handleAddSchool,
    handleUpdateSchool,
    handleApproveSchool,
    handleSuspendSchool,
    handleDeleteSchool,
    handleOpenSchool,
    handleChangeSchoolPlan,
    handleRequestSchoolPlan,
    handleAddBusRoute,
    handleAssignStudentRoute,
    handleUpdateTransportStatus,
    handleAddExpense,
    handleDeleteExpense,
    handleSubmitPublicPreReg,
    handleApprovePreReg,
    handleRejectPreReg,
    handleSubmitAbsence,
    handleApproveAbsence,
    handleVerifyPickup,
    handleAddHomework,
    handleDeleteHomework,
    handleWhatsAppSent,
    handleSaveStudent,
    handleDeleteStudent,
    handleTogglePayment,
    handleSendReminder,
    handleReceiptOpened,
    handleUpdateAttendance,
    handleMarkAllPresent,
    handleSaveAttendance,
    handleUpdateStudentDayStatus,
    handleLogStaffAttendance,
    handleArchiveMonth,
    handleToggleSalaryStatus,
    handleSaveClass,
    handleToggleArchiveClass,
    handleDeleteClass,
    handleExecuteTransfer,
    handleAddStaff,
    handleUpdateStaff,
    handleDeleteStaff,
    handleExecuteStaffTransfer,
    handleAssignStaffGroups,
    handleUpdateHrStatus,
    handleAddAnnouncement,
    handleDeleteAnnouncement,
    handleSaveSubject,
    handleReorderSubject,
    handleDeleteSubject,
    handleAddExemption,
    handleRemoveExemption,
    handleUpdateGradeEntry,
    handleUpdateGradeLock,
    handleCreateDocRequest,
    handleFulfillDocRequest,
    handleImportStudents,
    handleImportStaff,
    handleImportGrades,
    handleImportTransfers,
    handleSaveReport,
    handleAcknowledgeReport,
    handlePayInvoice,
    handleCloseFinancialMonth,
    handleCloseSuperAdminMonth,
  } = useScolify();

  if (!authSession) {
    return (
      <>
        <LoginPage
          lang={lang}
          darkMode={darkMode}
          schools={schools}
          students={students}
          staff={staff}
          credentials={credentials}
          onToggleLang={handleToggleLang}
          onChangeLang={handleChangeLang}
          onToggleDarkMode={handleToggleDarkMode}
          onAuthenticate={handleAuthenticate}
        />
        <Toast toast={toast} onDismiss={dismissToast} />
        <OfflineIndicator lang={lang} />
        {isLoading && (
          <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none no-print">
            <div className="px-3.5 py-2 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-lg flex items-center gap-2">
              <span className="w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              <span>
                {lang === 'ar'
                  ? 'جاري مزامنة البيانات السحابية...'
                  : lang === 'fr'
                  ? 'Synchronisation des données...'
                  : 'Syncing cloud data...'}
              </span>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="relative isolate min-h-screen flex flex-col">
      <AmbientRoleBackground
        role={role}
        schoolId={activeSchool?.id}
        schoolAccent={activeSchool?.accentColor}
      />
      <TopBar
        role={role}
        onRoleChange={setRole}
        lang={lang}
        onToggleLang={handleToggleLang}
        onChangeLang={handleChangeLang}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        onLogout={handleLogout}
        userName={
          lang === 'ar'
            ? authSession.displayNameAr
            : authSession.displayNameFr
        }
      />

      <main className="flex-1">
        {role !== 'superadmin' && (() => {
          const parentChildSchool =
            role === 'parent'
              ? schools?.find(
                  (s) =>
                    s.id ===
                    students?.find((st) => st.id === authSession?.studentId)?.schoolId
                )
              : undefined;
          const userSchool = role === 'parent' ? (parentChildSchool ?? activeSchool) : activeSchool;
          if (userSchool?.status === 'suspended') {
            return (
              <SuspendedSchoolScreen
                school={userSchool}
                lang={lang}
                onLogout={handleLogout}
              />
            );
          }
          return null;
        })()}

        {role === 'superadmin' && (
          <SuperAdminDashboard
            schools={schools}
            students={students}
            superAdminSnapshots={superAdminSnapshots}
            lang={lang}
            onAddSchool={handleAddSchool}
            onUpdateSchool={handleUpdateSchool}
            onApproveSchool={handleApproveSchool}
            onSuspendSchool={handleSuspendSchool}
            onDeleteSchool={handleDeleteSchool}
            onChangeSchoolPlan={handleChangeSchoolPlan}
            onOpenSchool={handleOpenSchool}
            onCloseSuperAdminMonth={handleCloseSuperAdminMonth}
          />
        )}

        {role === 'admin' && activeSchool && activeSchool.status !== 'suspended' && (
          <AdminDashboard
            schools={schools}
            activeSchool={activeSchool}
            onChangeSchool={setActiveSchoolId}
            onChangeSchoolPlan={handleRequestSchoolPlan}
            students={activeSchoolStudents}
            allStudents={students}
            classes={activeSchoolClasses}
            allClasses={classes}
            transfers={transfers}
            staffTransfers={staffTransfers}
            staff={activeSchoolStaff}
            announcements={activeSchoolAnnouncements}
            revenueSeries={revenueSeries}
            remindedIds={remindedIds}
            busRoutes={activeSchoolBusRoutes}
            transportAssignments={activeSchoolTransport}
            canteenMenu={activeSchoolCanteen}
            expenses={activeSchoolExpenses}
            preRegistrations={activeSchoolPreRegs}
            absenceRequests={activeSchoolAbsences}
            homework={activeSchoolHomework}
            gradesByStudent={gradesByStudent}
            curriculumSubjects={activeSchoolSubjects}
            exemptions={exemptions}
            gradebook={gradebook}
            publishedClasses={publishedClasses}
            publishedStudentReports={publishedStudentReports}
            submittedClasses={submittedClasses}
            lang={lang}
            onSaveStudent={handleSaveStudent}
            onDeleteStudent={handleDeleteStudent}
            onTogglePayment={handleTogglePayment}
            onSendReminder={handleSendReminder}
            onWhatsAppSent={handleWhatsAppSent}
            onReceiptOpened={handleReceiptOpened}
            onUpdateAttendance={handleUpdateAttendance}
            onMarkAllPresent={handleMarkAllPresent}
            onSaveAttendance={handleSaveAttendance}
            onSaveClass={handleSaveClass}
            onToggleArchiveClass={handleToggleArchiveClass}
            onDeleteClass={handleDeleteClass}
            onExecuteTransfer={handleExecuteTransfer}
            onToggleSalaryStatus={handleToggleSalaryStatus}
            onAddStaff={handleAddStaff}
            onUpdateStaff={handleUpdateStaff}
            onDeleteStaff={handleDeleteStaff}
            onExecuteStaffTransfer={handleExecuteStaffTransfer}
            onAssignStaffGroups={handleAssignStaffGroups}
            onUpdateHrStatus={handleUpdateHrStatus}
            onAddAnnouncement={handleAddAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onAddBusRoute={handleAddBusRoute}
            onAssignStudentRoute={handleAssignStudentRoute}
            onUpdateTransportStatus={handleUpdateTransportStatus}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onApprovePreReg={handleApprovePreReg}
            onRejectPreReg={handleRejectPreReg}
            onSubmitPublicPreReg={(req) => handleSubmitPublicPreReg(req)}
            onApproveAbsence={handleApproveAbsence}
            onAddHomework={handleAddHomework}
            onDeleteHomework={handleDeleteHomework}
            onSaveSubject={handleSaveSubject}
            onReorderSubject={handleReorderSubject}
            onDeleteSubject={handleDeleteSubject}
            onAddExemption={handleAddExemption}
            onRemoveExemption={handleRemoveExemption}
            onUpdateGradeEntry={handleUpdateGradeEntry}
            onToggleStudentReportPublish={handleToggleStudentReportPublish}
            onPublishClassGrades={handlePublishClassGrades}
            studentLogs={studentLogs}
            staffLogs={staffLogs}
            archivedMonths={activeSchoolArchivedMonths}
            onUpdateStudentDayStatus={handleUpdateStudentDayStatus}
            onLogStaffAttendance={handleLogStaffAttendance}
            onArchiveMonth={handleArchiveMonth}
            onImportStudents={handleImportStudents}
            onImportStaff={handleImportStaff}
            onImportGrades={handleImportGrades}
            onImportTransfers={handleImportTransfers}
            docRequests={activeSchoolDocRequests}
            onFulfillDocRequest={handleFulfillDocRequest}
            termGradebook={termGradebook}
            activeTerm={activeTerm}
            onChangeTerm={setActiveTerm}
            gradeLockConfig={gradeLockConfig}
            onUpdateGradeLock={handleUpdateGradeLock}
            financialSnapshots={financialSnapshots.filter(
              (s) => s.schoolId === activeSchool.id
            )}
            onCloseFinancialMonth={handleCloseFinancialMonth}
            tuitionPackages={tuitionPackages.filter(
              (p) => p.schoolId === activeSchool.id
            )}
            onUpdateTuitionPackage={handleUpdateTuitionPackage}
            adminNotifications={adminNotifications.filter(
              (n) => n.schoolId === activeSchool.id
            )}
            onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
            primaryEvals={primaryEvals}
            tamazightEnabled={tamazightEnabled}
            onToggleTamazight={() => setTamazightEnabled((v) => !v)}
            onUpdatePrimaryEval={handleUpdatePrimaryEval}
            onTogglePrimaryStudentPublish={handleTogglePrimaryStudentPublish}
            onPublishPrimaryLevelResults={handlePublishPrimaryLevelResults}
            onSaveRemedialResults={handleSaveRemedialResults}
          />
        )}

        {role === 'teacher' && activeSchool && activeSchool.status !== 'suspended' && (
          <TeacherView
            key={authSession.assignedClassId ?? activeSchool.id}
            schools={schools}
            activeSchool={activeSchool}
            onChangeSchool={setActiveSchoolId}
            classes={activeSchoolClasses.filter((c) => !c.archived)}
            students={activeSchoolStudents}
            staff={activeSchoolStaff}
            reports={reports}
            pickupPersons={pickupPersons}
            pickupLogs={activeSchoolPickupLogs}
            homework={activeSchoolHomework}
            curriculumSubjects={activeSchoolSubjects}
            exemptions={exemptions}
            gradebook={gradebook}
            publishedClasses={publishedClasses}
            publishedStudentReports={publishedStudentReports}
            submittedClasses={submittedClasses}
            primaryEvals={primaryEvals}
            tamazightEnabled={tamazightEnabled}
            onUpdatePrimaryEval={handleUpdatePrimaryEval}
            hasQrPickup={hasFeature(activeSchool.plan, 'qrPickup')}
            hasGrades={hasFeature(activeSchool.plan, 'grades')}
            lang={lang}
            onSaveReport={handleSaveReport}
            onUpdateAttendance={handleUpdateAttendance}
            onVerifyPickup={handleVerifyPickup}
            onAddHomework={handleAddHomework}
            onDeleteHomework={handleDeleteHomework}
            onUpdateGradeEntry={handleUpdateGradeEntry}
            onSubmitClassGradesForReview={(classId, term) =>
              handleSubmitClassGradesForReview(classId, term, {
                ar: authSession.displayNameAr,
                fr: authSession.displayNameFr,
              })
            }
            initialClassId={authSession.assignedClassId}
            activeStaffId={activeSchoolStaff[0]?.id}
            docRequests={activeSchoolDocRequests}
            onRequestDocument={handleCreateDocRequest}
            termGradebook={termGradebook}
            activeTerm={activeTerm}
            onChangeTerm={setActiveTerm}
            gradeLockConfig={gradeLockConfig}
          />
        )}

        {role === 'parent' && (() => {
          const parentChildSchool = schools.find(
            (s) =>
              s.id ===
              students.find((st) => st.id === authSession.studentId)?.schoolId
          );
          return (parentChildSchool ?? activeSchool)?.status !== 'suspended';
        })() && (
          <ParentView
            key={authSession.studentId ?? 'parent-default'}
            schools={schools}
            students={students}
            classes={classes}
            reports={reports}
            announcements={announcements}
            invoiceHistory={invoiceHistory}
            busRoutes={busRoutes}
            transportAssignments={transportAssignments}
            pickupPersons={pickupPersons}
            absenceRequests={absenceRequests}
            homework={homework}
            gradesByStudent={gradesByStudent}
            curriculumSubjects={curriculumSubjects}
            exemptions={exemptions}
            gradebook={gradebook}
            publishedClasses={publishedClasses}
            publishedStudentReports={publishedStudentReports}
            portfolioItems={portfolioItems}
            lang={lang}
            onAcknowledgeReport={handleAcknowledgeReport}
            onPayInvoice={handlePayInvoice}
            onSubmitAbsence={handleSubmitAbsence}
            onReceiptOpened={handleReceiptOpened}
            onOpenPreReg={(schoolId) => setParentPreRegSchoolId(schoolId)}
            initialChildId={authSession.studentId}
            docRequests={docRequests}
            onRequestDocument={handleCreateDocRequest}
            termGradebook={termGradebook}
            activeTerm={activeTerm}
            onChangeTerm={setActiveTerm}
            primaryEvals={primaryEvals}
            tamazightEnabled={tamazightEnabled}
            parentNotifications={parentNotifications}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-indigo-200/50 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md py-5 px-6 mt-8 no-print">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>
            © 2026 Scolify ·{' '}
            {role === 'superadmin'
              ? lang === 'ar'
                ? 'منصة متعددة المؤسسات'
                : 'Plateforme Multi-Écoles'
              : activeSchool
              ? lang === 'ar'
                ? activeSchool.nameAr
                : activeSchool.nameFr
              : ''}
          </span>
          <span>
            {lang === 'ar'
              ? 'منصة إدارة رياض الأطفال والمدارس الخاصة في الجزائر'
              : 'Plateforme SaaS pour crèches & écoles privées en Algérie'}
          </span>
        </div>
      </footer>

      <Toast toast={toast} onDismiss={dismissToast} />
      <OfflineIndicator lang={lang} />
      {isLoading && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none no-print">
          <div className="px-3.5 py-2 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-lg flex items-center gap-2">
            <span className="w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            <span>
              {lang === 'ar'
                ? 'جاري مزامنة البيانات السحابية...'
                : lang === 'fr'
                ? 'Synchronisation des données...'
                : 'Syncing cloud data...'}
            </span>
          </div>
        </div>
      )}

      {parentPreRegSchoolId && (() => {
        const targetSchool = schools?.find((s) => s.id === parentPreRegSchoolId) ?? activeSchool;
        return targetSchool ? (
          <PublicRegistrationModal
            open={true}
            onClose={() => setParentPreRegSchoolId(null)}
            school={targetSchool}
            classes={classes.filter((c) => c.schoolId === targetSchool.id)}
            tuitionPackages={tuitionPackages}
            lang={lang}
            onSubmit={(req) => handleSubmitPublicPreReg(req, targetSchool.id)}
          />
        ) : null;
      })()}

      <CredentialsCardModal
        credential={activeCredentialCard}
        lang={lang}
        onClose={() => setActiveCredentialCard(null)}
        onCopied={(msg) => showToast(msg)}
      />

      <WelcomeModal
        session={welcomeSession}
        school={activeSchool}
        lang={lang}
        onDismiss={() => setWelcomeSession(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ScolifyProvider>
      <AppShell />
    </ScolifyProvider>
  );
}
